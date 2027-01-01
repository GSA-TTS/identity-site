require 'json'
require 'spec_helper'

RSpec.describe 'pricing page' do
  let(:page) { Nokogiri::HTML(file_at('/partners/pricing/')) }

  it 'shows both prices' do
    text = page.at_css('main').text
    expect(text).to include('$1')
    expect(text).to include('2.5¢')
  end

  it 'lists every agency in the form and its source in the table' do
    agencies = JSON.parse(File.read('_data/pricing_agencies.json'))
    expect(page.css('#agency option').length).to eq(agencies.length + 1)

    rows = page.css('.pricing__all tbody tr')
    expect(rows.length).to eq(agencies.count { |agency| agency['people'] })
    expect(rows.map { |row| row.at_css('td').text.strip }).to all(match(/\S/))
  end
end
