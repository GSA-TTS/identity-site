require 'spec_helper'

RSpec.describe 'layout' do
  let(:page) { Nokogiri::HTML(file_at('/')) }

  it 'has correctly configured system-status meta tag' do
    meta = page.at_css('meta[name="system-status"]')
    expect(meta[:content]).to eq('Login.gov site up and running')
  end

  %w[/ /es/ /fr/ /zh/].each do |path|
    it "shows the Login.gov status in place of the government banner on #{path}" do
      page = Nokogiri::HTML(file_at(path))

      expect(page.at_css('header .status-bar')).to be_truthy
      expect(page.at_css('.usa-banner')).to be_nil
    end
  end

  it 'shows the government banner, and not the status, on other pages' do
    page = Nokogiri::HTML(file_at('/what-is-login/'))

    expect(page.at_css('header .usa-banner')).to be_truthy
    expect(page.at_css('.status-bar')).to be_nil
  end
end
