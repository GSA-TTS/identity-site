require 'spec_helper'

RSpec.describe 'pricing page' do
  let(:text) { Nokogiri::HTML(file_at('/partners/pricing/')).at_css('main').text }

  it 'shows both prices and how to get an estimate' do
    expect(text).to include('$1')
    expect(text).to include('2.5¢')
    expect(text).to include('Contact our partnerships team for an estimate')
  end
end
