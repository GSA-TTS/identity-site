require 'spec_helper'

RSpec.describe 'layout' do
  let(:page) { Nokogiri::HTML(file_at('/')) }

  it 'has correctly configured system-status meta tag' do
    meta = page.at_css('meta[name="system-status"]')
    expect(meta[:content]).to eq('Login.gov site up and running')
  end

  it 'has no app banner until the app has a store ID' do
    expect(SITE_CONFIG['app_store_id']).to be_nil
    expect(page.at_css('meta[name="apple-itunes-app"]')).to be_nil
  end
end
